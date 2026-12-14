import React, { useCallback, useState, useRef } from 'react'
import { useDropzone } from 'react-dropzone'
import { motion, AnimatePresence } from 'framer-motion'
import { Upload, File, X, ArrowUpRight, StopCircle, CheckCircle2 } from 'lucide-react'
import { fileAPI } from '../utils/api'
import { formatFileSize } from '../utils'
import { useSocket } from '../contexts/SocketContext'
import toast from 'react-hot-toast'

const FileUpload = ({ onUploadSuccess, selectedFiles: externalSelectedFiles, uploading: externalUploading, onStateChange }) => {
  const [internalSelectedFiles, setInternalSelectedFiles] = useState([])
  const [internalUploading, setInternalUploading] = useState(false)
  const [fileProgress, setFileProgress] = useState({})
  const [currentUploadInfo, setCurrentUploadInfo] = useState(null)
  const abortControllerRef = useRef(null)

  const selectedFiles = externalSelectedFiles || internalSelectedFiles
  const uploading = externalUploading !== undefined ? externalUploading : internalUploading

  const updateState = useCallback((newState) => {
    if (onStateChange) {
      onStateChange(prev => ({ ...prev, ...newState }))
    } else {
      if (newState.selectedFiles !== undefined) {
        setInternalSelectedFiles(newState.selectedFiles)
      }
      if (newState.uploading !== undefined) {
        setInternalUploading(newState.uploading)
      }
    }
  }, [onStateChange])

  const { currentChannel } = useSocket()

  const onDrop = useCallback((acceptedFiles, fileRejections) => {
    if (fileRejections && fileRejections.length > 0) {
      fileRejections.forEach(rejection => {
        toast.error(`文件 ${rejection.file.name} 无法添加: ${rejection.errors.map(e => e.message).join(', ')}`)
      })
    }
    if (acceptedFiles && acceptedFiles.length > 0) {
      const newSelectedFiles = [...selectedFiles, ...acceptedFiles]
      updateState({ selectedFiles: newSelectedFiles })
    }
  }, [selectedFiles, updateState])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    multiple: true,
    disabled: uploading,
  })

  const cancelUpload = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort()
      abortControllerRef.current = null
      toast('已取消上传', { icon: '⏹️' })
    }
  }

  const uploadFiles = async () => {
    if (selectedFiles.length === 0) {
      toast.error('请先选择文件')
      return
    }

    const filesToUpload = [...selectedFiles]
    const totalBytes = filesToUpload.reduce((sum, f) => sum + (f.size || 0), 0)
    const uploaderName = (localStorage.getItem('senderName') || '').trim() || '匿名用户'

    const controller = new AbortController()
    abortControllerRef.current = controller

    updateState({ uploading: true })
    setFileProgress({})
    setCurrentUploadInfo({
      completedCount: 0,
      totalCount: filesToUpload.length,
      overallPercent: 0,
      loadedBytes: 0,
      totalBytes,
      speedBytesPerSec: 0,
    })

    let successCount = 0
    let failCount = 0
    let completedBytes = 0
    let cancelled = false
    const startTime = Date.now()

    for (let i = 0; i < filesToUpload.length; i++) {
      if (controller.signal.aborted) {
        cancelled = true
        break
      }

      const file = filesToUpload[i]
      try {
        const formData = new FormData()
        formData.append('file', file)
        formData.append('channel', currentChannel)
        formData.append('uploader_name', uploaderName)

        await fileAPI.uploadFile(
          formData,
          ({ loaded, total, percent }) => {
            setFileProgress(prev => ({ ...prev, [i]: percent }))
            const currentLoaded = completedBytes + Math.min(loaded, file.size || total)
            const elapsedSec = Math.max(0.1, (Date.now() - startTime) / 1000)
            const overallPercent = totalBytes > 0
              ? Math.min(100, Math.round((currentLoaded * 100) / totalBytes))
              : percent
            setCurrentUploadInfo({
              completedCount: i,
              totalCount: filesToUpload.length,
              overallPercent,
              loadedBytes: currentLoaded,
              totalBytes,
              speedBytesPerSec: currentLoaded / elapsedSec,
            })
          },
          controller.signal
        )

        setFileProgress(prev => ({ ...prev, [i]: 100 }))
        completedBytes += file.size || 0
        successCount++
      } catch (error) {
        if (controller.signal.aborted || error === 'canceled' || error?.code === 'ERR_CANCELED') {
          cancelled = true
          break
        }
        console.error('上传失败:', error)
        failCount++
        let errorMessage = `${file.name} 上传失败`
        if (error && typeof error === 'object') {
          if (error.error) {
            errorMessage = `${file.name}: ${error.error}`
          } else if (error.message) {
            errorMessage = `${file.name}: ${error.message}`
          }
        } else if (typeof error === 'string') {
          errorMessage = `${file.name}: ${error}`
        }
        toast.error(errorMessage, { duration: 5000 })
      }
    }

    abortControllerRef.current = null
    updateState({ uploading: false, selectedFiles: cancelled ? selectedFiles : [] })
    setCurrentUploadInfo(null)
    setFileProgress({})

    if (successCount > 0) {
      toast.success(`成功上传 ${successCount} 个文件${failCount > 0 ? `，${failCount} 个失败` : ''}`)
      onUploadSuccess && onUploadSuccess()
    }
  }

  const removeFile = (index) => {
    if (uploading) return
    const newSelectedFiles = selectedFiles.filter((_, i) => i !== index)
    updateState({ selectedFiles: newSelectedFiles })
  }

  return (
    <div className="p-3 md:p-5 border-b border-border/70 bg-card/20 flex-shrink-0">
      <div className="max-w-4xl mx-auto">
        {/* 拖拽上传核心卡片（紧凑布局，给文件列表留出更多视野） */}
        <div
          {...getRootProps()}
          className={`relative overflow-hidden rounded-2xl border transition-all duration-200 ${
            uploading ? 'opacity-70 cursor-not-allowed' : 'cursor-pointer'
          } p-4 md:p-5 text-center group ${
            isDragActive
              ? 'border-primary bg-primary/10 ring-4 ring-primary/15'
              : 'border-border/80 hover:border-primary/50 bg-card/60 hover:bg-card/90 shadow-sm hover:shadow-md'
          }`}
        >
          <input {...getInputProps()} />

          <div className="absolute top-0 right-0 w-56 h-56 bg-primary/5 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20 group-hover:bg-primary/10 transition-all duration-300" />

          <div className="relative z-10 flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4">
            <div className={`w-10 h-10 md:w-12 md:h-12 rounded-xl flex items-center justify-center flex-shrink-0 transition-transform duration-200 group-hover:scale-105 shadow-sm ${
              isDragActive ? 'bg-primary text-primary-foreground' : 'bg-primary/10 text-primary border border-primary/20'
            }`}>
              <Upload className="w-5 h-5" />
            </div>

            {isDragActive ? (
              <div className="sm:text-left">
                <p className="text-sm md:text-base font-semibold text-primary">松开鼠标，即可加入待传列表</p>
                <p className="text-xs text-muted-foreground mt-0.5">支持多文件与任意格式同时拖拽</p>
              </div>
            ) : (
              <div className="sm:text-left">
                <p className="text-sm font-semibold text-foreground tracking-tight">
                  拖拽文件到此处，或 <span className="text-primary hover:underline font-bold">点击选择文件</span>
                </p>
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-1.5 mt-1.5 text-[11px] text-muted-foreground">
                  <span className="px-2 py-0.5 rounded-full bg-muted/60">不限格式</span>
                  <span className="px-2 py-0.5 rounded-full bg-muted/60">不限大小</span>
                  <span className="px-2 py-0.5 rounded-full bg-muted/60">局域网千兆直连</span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* 已选文件待传列表 */}
        <AnimatePresence>
          {selectedFiles.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="mt-3 bg-card/80 border border-border/80 rounded-xl p-3.5 shadow-sm"
            >
              <div className="flex items-center justify-between mb-2.5">
                <div className="flex items-center space-x-2">
                  <span className="text-xs font-semibold text-foreground">
                    待上传队列
                  </span>
                  <span className="text-[11px] px-2 py-0.5 rounded-full bg-primary/10 text-primary font-mono font-medium">
                    {selectedFiles.length} 个
                  </span>
                </div>
                {!uploading && (
                  <button
                    onClick={() => updateState({ selectedFiles: [] })}
                    className="text-xs text-muted-foreground hover:text-destructive transition-colors"
                  >
                    清空已选
                  </button>
                )}
              </div>

              {/* 总体上传进度条 */}
              {uploading && currentUploadInfo && (
                <div className="mb-3 p-2.5 rounded-lg bg-primary/5 border border-primary/20 space-y-1.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-medium text-foreground">
                      正在上传 ({Math.min(currentUploadInfo.completedCount + 1, currentUploadInfo.totalCount)}/{currentUploadInfo.totalCount})
                    </span>
                    <span className="font-mono text-primary font-semibold">
                      {currentUploadInfo.overallPercent}%
                      {currentUploadInfo.speedBytesPerSec > 0 && ` · ${formatFileSize(currentUploadInfo.speedBytesPerSec)}/s`}
                    </span>
                  </div>
                  <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
                    <div
                      className="h-full bg-primary rounded-full transition-all duration-150"
                      style={{ width: `${currentUploadInfo.overallPercent}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[10px] font-mono text-muted-foreground">
                    <span>{formatFileSize(currentUploadInfo.loadedBytes)} / {formatFileSize(currentUploadInfo.totalBytes)}</span>
                  </div>
                </div>
              )}

              <div className="space-y-1.5 max-h-36 overflow-y-auto custom-scrollbar pr-1">
                {selectedFiles.map((file, index) => {
                  const pct = fileProgress[index]
                  return (
                    <motion.div
                      key={`${file.name}-${file.size}-${index}`}
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      className="p-2 bg-muted/40 hover:bg-muted/70 rounded-lg border border-border/50 text-xs transition-colors"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-2.5 min-w-0 flex-1">
                          <div className="w-6 h-6 rounded bg-primary/10 text-primary flex items-center justify-center flex-shrink-0">
                            {pct === 100 ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /> : <File className="w-3.5 h-3.5" />}
                          </div>
                          <span className="font-medium text-foreground truncate flex-1">{file.name}</span>
                          <span className="text-muted-foreground font-mono text-[11px] flex-shrink-0">
                            {pct !== undefined ? `${pct}% · ` : ''}{formatFileSize(file.size)}
                          </span>
                        </div>

                        {!uploading && (
                          <button
                            onClick={() => removeFile(index)}
                            className="p-1 rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors ml-2"
                            title="移除"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                      {pct !== undefined && pct < 100 && (
                        <div className="mt-1.5 h-1 w-full bg-muted rounded-full overflow-hidden">
                          <div
                            className="h-full bg-primary rounded-full transition-all duration-150"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      )}
                    </motion.div>
                  )
                })}
              </div>

              {/* 开始上传 / 取消按钮 */}
              <div className="flex items-center justify-end gap-2 pt-3 mt-3 border-t border-border/60">
                {uploading && (
                  <button
                    onClick={cancelUpload}
                    className="px-3.5 py-2 rounded-lg border border-destructive/30 text-destructive hover:bg-destructive/10 font-medium text-xs transition-colors flex items-center space-x-1.5"
                  >
                    <StopCircle className="w-3.5 h-3.5" />
                    <span>取消上传</span>
                  </button>
                )}
                <button
                  onClick={uploadFiles}
                  disabled={uploading}
                  className="px-4 py-2 bg-primary text-primary-foreground rounded-lg font-medium text-xs md:text-sm hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-150 flex items-center space-x-2 shadow-sm shadow-primary/20"
                >
                  {uploading ? (
                    <>
                      <div className="w-3.5 h-3.5 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
                      <span>正在上传 {currentUploadInfo?.overallPercent ?? 0}%...</span>
                    </>
                  ) : (
                    <>
                      <ArrowUpRight className="w-4 h-4" />
                      <span>开始上传并广播 ({selectedFiles.length})</span>
                    </>
                  )}
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}

export default FileUpload
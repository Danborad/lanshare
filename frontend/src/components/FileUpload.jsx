import React, { useCallback, useState } from 'react'
import { useDropzone } from 'react-dropzone'
import { motion, AnimatePresence } from 'framer-motion'
import { Upload, File, X, Sparkles, ArrowUpRight } from 'lucide-react'
import { fileAPI } from '../utils/api'
import { useSocket } from '../contexts/SocketContext'
import toast from 'react-hot-toast'

const FileUpload = ({ onUploadSuccess, selectedFiles: externalSelectedFiles, uploading: externalUploading, onStateChange }) => {
  const [internalSelectedFiles, setInternalSelectedFiles] = useState([])
  const [internalUploading, setInternalUploading] = useState(false)
  
  const selectedFiles = externalSelectedFiles || internalSelectedFiles
  const uploading = externalUploading !== undefined ? externalUploading : internalUploading
  
  const updateState = (newState) => {
    if (onStateChange) {
      onStateChange(newState)
    } else {
      if (newState.selectedFiles !== undefined) {
        setInternalSelectedFiles(newState.selectedFiles)
      }
      if (newState.uploading !== undefined) {
        setInternalUploading(newState.uploading)
      }
    }
  }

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
  })

  const uploadFiles = async () => {
    if (selectedFiles.length === 0) {
      toast.error('请先选择文件')
      return
    }

    updateState({ uploading: true })

    let successCount = 0
    let failCount = 0

    for (const file of selectedFiles) {
      try {
        const formData = new FormData()
        formData.append('file', file)
        formData.append('channel', currentChannel)
        formData.append('uploader_name', '用户')

        await fileAPI.uploadFile(formData)
        toast.success(`${file.name} 上传成功`)
        successCount++

      } catch (error) {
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

    await new Promise(resolve => setTimeout(resolve, 100))
    updateState({ uploading: false, selectedFiles: [] })
    
    if (successCount > 0) {
      toast.success(`成功上传 ${successCount} 个文件${failCount > 0 ? `，${failCount} 个失败` : ''}`)
    }
    
    onUploadSuccess && onUploadSuccess()
  }

  const removeFile = (index) => {
    const newSelectedFiles = selectedFiles.filter((_, i) => i !== index)
    updateState({ selectedFiles: newSelectedFiles })
  }

  return (
    <div className="p-4 md:p-6 border-b border-border/70 bg-card/20">
      <div className="max-w-4xl mx-auto">
        {/* 拖拽上传核心卡片 */}
        <div
          {...getRootProps()}
          className={`relative overflow-hidden rounded-2xl border transition-all duration-200 cursor-pointer p-6 md:p-7 text-center group ${
            isDragActive
              ? 'border-primary bg-primary/10 ring-4 ring-primary/15'
              : 'border-border/80 hover:border-primary/50 bg-card/60 hover:bg-card/90 shadow-sm hover:shadow-md'
          }`}
        >
          <input {...getInputProps()} />

          {/* 背景微光 */}
          <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20 group-hover:bg-primary/10 transition-all duration-300" />

          <div className="relative z-10 flex flex-col items-center">
            <div className={`w-12 h-12 md:w-14 md:h-14 rounded-2xl flex items-center justify-center mb-3 transition-transform duration-200 group-hover:scale-105 shadow-sm ${
              isDragActive ? 'bg-primary text-primary-foreground' : 'bg-primary/10 text-primary border border-primary/20'
            }`}>
              <Upload className="w-6 h-6" />
            </div>

            {isDragActive ? (
              <div>
                <p className="text-base font-semibold text-primary">松开鼠标，即可加入待传列表</p>
                <p className="text-xs text-muted-foreground mt-1">支持多文件与任意格式同时拖拽</p>
              </div>
            ) : (
              <div>
                <p className="text-sm md:text-base font-semibold text-foreground tracking-tight">
                  拖拽文件到此处，或 <span className="text-primary hover:underline font-bold">点击选择文件</span>
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2 mt-2 text-[11px] md:text-xs text-muted-foreground">
                  <span className="px-2 py-0.5 rounded-full bg-muted/60">不限文件格式</span>
                  <span>•</span>
                  <span className="px-2 py-0.5 rounded-full bg-muted/60">无文件大小限制</span>
                  <span>•</span>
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
              className="mt-4 bg-card/80 border border-border/80 rounded-xl p-4 shadow-sm"
            >
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center space-x-2">
                  <span className="text-xs font-semibold text-foreground">
                    待上传队列
                  </span>
                  <span className="text-[11px] px-2 py-0.5 rounded-full bg-primary/10 text-primary font-mono font-medium">
                    {selectedFiles.length} 个
                  </span>
                </div>
                <button
                  onClick={() => updateState({ selectedFiles: [] })}
                  className="text-xs text-muted-foreground hover:text-destructive transition-colors"
                >
                  清空已选
                </button>
              </div>

              <div className="space-y-2 max-h-36 overflow-y-auto custom-scrollbar pr-1">
                {selectedFiles.map((file, index) => (
                  <motion.div
                    key={`${file.name}-${index}`}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="flex items-center justify-between p-2.5 bg-muted/40 hover:bg-muted/70 rounded-lg border border-border/50 text-xs transition-colors"
                  >
                    <div className="flex items-center space-x-2.5 min-w-0 flex-1">
                      <div className="w-6 h-6 rounded bg-primary/10 text-primary flex items-center justify-center flex-shrink-0">
                        <File className="w-3.5 h-3.5" />
                      </div>
                      <span className="font-medium text-foreground truncate flex-1">{file.name}</span>
                      <span className="text-muted-foreground font-mono text-[11px] flex-shrink-0">
                        {(file.size / (1024 * 1024)).toFixed(2)} MB
                      </span>
                    </div>

                    <button
                      onClick={() => removeFile(index)}
                      className="p-1 rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors ml-2"
                      title="移除"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </motion.div>
                ))}
              </div>

              {/* 开始上传主按钮 */}
              <div className="flex items-center justify-end pt-3 mt-3 border-t border-border/60">
                <button
                  onClick={uploadFiles}
                  disabled={uploading}
                  className="px-5 py-2 bg-primary text-primary-foreground rounded-lg font-medium text-xs md:text-sm hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-150 flex items-center space-x-2 shadow-sm shadow-primary/20"
                >
                  {uploading ? (
                    <>
                      <div className="w-3.5 h-3.5 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
                      <span>正在急速上传...</span>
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
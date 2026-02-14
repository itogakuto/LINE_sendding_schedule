import React from 'react';

interface AvatarProps {
  src: string;
  alt: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  selected?: boolean;
}

const Avatar: React.FC<AvatarProps> = ({ src, alt, size = 'md', className = '', selected = false }) => {
  const sizeClasses = {
    sm: 'w-8 h-8',
    md: 'w-12 h-12',
    lg: 'w-16 h-16',
    xl: 'w-24 h-24'
  };

  return (
    <div className={`relative inline-block ${className}`}>
      <img
        src={src}
        alt={alt}
        className={`
          ${sizeClasses[size]} 
          rounded-full object-cover border-2 
          ${selected ? 'border-[#06C755] ring-2 ring-[#06C755] ring-offset-2' : 'border-gray-200'}
          transition-all duration-200
        `}
      />
      {selected && (
        <div className="absolute -bottom-1 -right-1 bg-[#06C755] text-white rounded-full p-0.5 border-2 border-white">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
          </svg>
        </div>
      )}
    </div>
  );
};

export default Avatar;
